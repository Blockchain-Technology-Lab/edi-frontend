import type { CSSProperties } from 'react'
import { Link, useRouterState } from '@tanstack/react-router'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faHouse } from '@fortawesome/free-solid-svg-icons'
import { homeTo } from '@/routes/routePaths'
import { LAYER_CONFIG, LAYER_KEYS } from '@/config/layers'

// The number keys match useKeyboardShortcuts: 0 for Home, then 1, 2, …
// for the enabled layers in order.
const navItems = [
  {
    label: 'Home',
    path: homeTo,
    icon: faHouse,
    color: 'var(--color-primary)'
  },
  ...LAYER_KEYS.filter((key) => LAYER_CONFIG[key].enabled).map((key) => ({
    label: LAYER_CONFIG[key].label,
    path: LAYER_CONFIG[key].path,
    icon: LAYER_CONFIG[key].icon,
    color: LAYER_CONFIG[key].color
  }))
]

export function TopNav() {
  const { location } = useRouterState()
  const isActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(`${path}/`)

  return (
    <nav
      aria-label="Main"
      className="border-b border-base-300 bg-base-100 px-2 py-1.5 shadow-sm sm:px-4"
    >
      {/* The current page is a soft pill.
          Phones: everything fits in one row; the current page shows its
          name and the rest show their icons. Tablets: one equal column per
          item, icon over label. Wider screens: icon + label. */}
      <div>
        <ul
          className="flex gap-1 sm:grid lg:flex"
          style={{
            gridTemplateColumns: `repeat(${navItems.length}, minmax(0, 1fr))`
          }}
        >
          {navItems.map((item, index) => {
            const active = isActive(item.path)
            return (
              <li
                key={item.label}
                className={`min-w-0 lg:flex-none ${active ? 'shrink-0' : 'flex-1'}`}
              >
                <Link
                  to={item.path}
                  title={`${item.label} (press ${index})`}
                  aria-label={item.label}
                  aria-current={active ? 'page' : undefined}
                  style={{ '--accent': item.color } as CSSProperties}
                  className={`group flex h-9 items-center justify-center gap-1.5 rounded-lg px-1 text-xs font-medium sm:h-auto sm:flex-col sm:gap-0.5 sm:py-1.5 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-primary sm:px-1 sm:text-xs lg:flex-row lg:gap-2 lg:px-4 lg:text-sm ${
                    active
                      ? 'bg-base-200 px-3 font-semibold text-base-content'
                      : 'text-base-content/65 hover:bg-base-200/60 hover:text-base-content'
                  }`}
                >
                  {/* Each layer's icon takes its colour when current or hovered. */}
                  <FontAwesomeIcon
                    icon={item.icon}
                    className={`size-4 shrink-0 transition-colors duration-150 lg:size-3.5 ${
                      active
                        ? 'text-(--accent)'
                        : 'text-base-content/45 group-hover:text-(--accent)'
                    }`}
                  />
                  <span
                    className={`max-w-full truncate ${active ? '' : 'max-sm:hidden'}`}
                  >
                    {item.label}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </nav>
  )
}
