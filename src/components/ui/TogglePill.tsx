interface TogglePillProps {
  checked: boolean
  color?: string
  bgClass?: string
  uncheckedClass?: string
  // rsp: sm on phones, larger from the sm breakpoint.
  // compact: smaller on phones, sm from the sm breakpoint.
  size?: 'sm' | 'rsp' | 'compact'
  hoverable?: boolean
}

export function TogglePill({
  checked,
  color,
  bgClass = 'bg-primary',
  uncheckedClass = 'bg-base-300',
  size = 'sm',
  hoverable = false
}: TogglePillProps) {

  return (
    <div
      className={[
        'rounded-full transition-all duration-200 relative shrink-0',
        "after:content-[''] after:absolute after:top-0.5 after:left-0.5",
        'after:bg-white after:rounded-full after:transition-all after:shadow-sm',
        size === 'rsp'
          ? 'w-9 h-5 sm:w-11 sm:h-6 after:h-4 after:w-4 sm:after:h-5 sm:after:w-5 peer-checked:after:translate-x-4 sm:peer-checked:after:translate-x-5'
          : size === 'compact'
            ? 'w-7 h-4 sm:w-9 sm:h-5 after:h-3 after:w-3 sm:after:h-4 sm:after:w-4 peer-checked:after:translate-x-3 sm:peer-checked:after:translate-x-4'
            : 'w-9 h-5 after:h-4 after:w-4 peer-checked:after:translate-x-4',
        checked
          ? (color ? '' : bgClass)
          : `${uncheckedClass}${hoverable ? ' group-hover:bg-base-content/20' : ''}`
      ].join(' ')}
      style={checked && color ? { backgroundColor: color } : {}}
    />
  )
}
