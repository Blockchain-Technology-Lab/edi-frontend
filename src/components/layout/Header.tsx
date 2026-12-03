import { Link } from '@tanstack/react-router'
import { useContext } from 'react'
import { ThemeToggle } from '@/components'
import { ThemeContext } from '@/contexts'
import {
  UOE_LOGO,
  UOE_LOGO_WHITE,
  WATERMARK_BLACK_2X,
  WATERMARK_WHITE_2X
} from '@/utils/paths'
import { indexRoute } from '@/router'

export function Header() {
  const { theme } = useContext(ThemeContext)
  const dark = theme === 'dim'
  const logoSrc = dark ? WATERMARK_WHITE_2X : WATERMARK_BLACK_2X

  return (
    <header className="w-full border-b border-base-300 bg-base-100">
      {/* Institution accent stripe */}
      <div className="h-1 w-full bg-primary" />

      <div className="grid grid-cols-[auto_1fr_auto] items-center gap-3 px-4 py-2 sm:gap-6 sm:px-6 sm:py-2.5">
        <Link
          to={indexRoute.to}
          aria-label="Edinburgh Decentralisation Index: home"
          className="flex shrink-0 items-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          <img src={logoSrc} alt="" className="h-11 w-auto sm:h-14" />
        </Link>

        {/* The logo already spells out the name on phones. */}
        <Link
          to={indexRoute.to}
          className="group min-w-0 text-center max-sm:sr-only"
        >
          <h1 className="truncate font-serif text-base font-bold leading-snug tracking-tight text-base-content transition-colors group-hover:text-base-content/80 md:text-lg">
            Edinburgh Decentralisation Index
          </h1>
          <p className="mt-0.5 hidden font-mono text-[10px] uppercase tracking-[0.18em] text-base-content/45 md:block">
            Blockchain Technology Laboratory
          </p>
        </Link>

        <div className="col-start-3 flex shrink-0 items-center gap-2 sm:gap-4">
          <a
            href="https://www.ed.ac.uk/"
            target="_blank"
            rel="noopener noreferrer"
            title="University of Edinburgh"
            className="rounded-md opacity-80 transition-opacity duration-200 hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          >
            {/* White lettering, crest in colour, on the dark theme. */}
            <img
              src={dark ? UOE_LOGO_WHITE : UOE_LOGO}
              alt="University of Edinburgh"
              className="h-7 w-auto object-contain sm:h-8 md:h-10"
            />
          </a>
          <div className="hidden h-6 w-px bg-base-300 sm:block" />
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}
