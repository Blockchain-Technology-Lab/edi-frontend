import { useEffect, useRef, useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import {
  faCaretDown,
  faChevronLeft,
  faChevronRight
} from '@fortawesome/free-solid-svg-icons'
import { formatPeriodKey } from '@/utils'

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec'
]

// Month picker: a button showing the choice, opening a year stepper over a
// 12-month grid. Months without data are disabled; "Latest" clears it.
export function PeriodPicker({
  periods,
  picked,
  onPick
}: {
  // Month keys (year * 12 + month) that have data, oldest first.
  periods: number[]
  // null = Latest.
  picked: number | null
  onPick: (period: number | null) => void
}) {
  const [open, setOpen] = useState(false)
  const latest = periods[periods.length - 1]
  const [year, setYear] = useState(Math.floor((picked ?? latest) / 12))
  const ref = useRef<HTMLDivElement>(null)
  const available = new Set(periods)
  const firstYear = Math.floor(periods[0] / 12)
  const lastYear = Math.floor(latest / 12)

  // Close on an outside click or Escape.
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const toggle = () => {
    // Open on the year of the current choice.
    if (!open) setYear(Math.floor((picked ?? latest) / 12))
    setOpen(!open)
  }
  const choose = (period: number | null) => {
    onPick(period)
    setOpen(false)
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="btn btn-ghost btn-xs gap-1 text-sm font-semibold tabular-nums"
      >
        {picked === null ? 'Latest' : formatPeriodKey(picked, 'month')}
        <FontAwesomeIcon icon={faCaretDown} className="w-2.5 h-2.5" />
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="Choose a month"
          className="absolute right-0 top-full z-30 mt-1 w-60 rounded-lg border border-base-300 bg-base-100 p-2 shadow-lg"
        >
          <div className="mb-1.5 flex items-center justify-between gap-1">
            <button
              type="button"
              className="btn btn-ghost btn-xs btn-square"
              aria-label="Previous year"
              disabled={year <= firstYear}
              onClick={() => setYear(year - 1)}
            >
              <FontAwesomeIcon icon={faChevronLeft} className="w-2.5 h-2.5" />
            </button>
            <span className="text-sm font-semibold tabular-nums">{year}</span>
            <button
              type="button"
              className="btn btn-ghost btn-xs btn-square"
              aria-label="Next year"
              disabled={year >= lastYear}
              onClick={() => setYear(year + 1)}
            >
              <FontAwesomeIcon icon={faChevronRight} className="w-2.5 h-2.5" />
            </button>
            <button
              type="button"
              className={`btn btn-xs ml-auto ${picked === null ? 'btn-primary' : 'btn-ghost text-primary'}`}
              onClick={() => choose(null)}
            >
              Latest
            </button>
          </div>
          <div className="grid grid-cols-4 gap-1">
            {MONTHS.map((name, month) => {
              const period = year * 12 + month
              const has = available.has(period)
              const selected = picked === period
              return (
                <button
                  key={name}
                  type="button"
                  disabled={!has}
                  aria-pressed={selected}
                  aria-label={formatPeriodKey(period, 'month')}
                  onClick={() => choose(period)}
                  className={`btn btn-xs h-7 font-normal ${selected ? 'btn-primary' : 'btn-ghost'}`}
                >
                  {name}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
