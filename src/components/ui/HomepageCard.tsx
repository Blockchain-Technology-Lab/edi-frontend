import type { ReactNode } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faFileLines } from '@fortawesome/free-solid-svg-icons'
import { faGithub } from '@fortawesome/free-brands-svg-icons'

import { Link } from '@tanstack/react-router'

type HomepageCardProps = {
  title: string
  desc: string
  icon: ReactNode
  onPress: () => void
  disabled?: boolean
  background: string
  github?: string
  methodologyLink?: string
}

export function HomepageCard({
  title,
  desc,
  icon,
  background,
  onPress,
  disabled = false,
  github = '',
  methodologyLink = ''
}: HomepageCardProps) {
  return (
    <div
      onClick={!disabled ? onPress : undefined}
      className={`group card border border-base-300 bg-base-100 overflow-hidden transition-all duration-200 has-[button:focus-visible]:outline-2 has-[button:focus-visible]:outline-offset-2 has-[button:focus-visible]:outline-primary
        ${disabled
          ? 'opacity-60 cursor-not-allowed'
          : 'cursor-pointer hover:shadow-lg hover:border-primary/30 hover:-translate-y-0.5'
        }`}
    >
      <figure className="relative aspect-[2/1] w-full overflow-hidden bg-base-200">
        <img
          src={background}
          alt={title}
          className="object-cover w-full h-full transition-transform duration-300 group-hover:scale-105"
        />
        {disabled && (
          <span className="absolute top-2.5 right-2.5 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-base-100/80 backdrop-blur-sm text-base-content/60 border border-base-300">
            Coming Soon
          </span>
        )}
      </figure>

      <div className="p-4 flex flex-col gap-2 flex-1 relative">
        {/* Watermark icon */}
        <div className="absolute top-3 right-3 opacity-[0.06] text-base-content pointer-events-none text-4xl">
          {icon}
        </div>

        <h2 className="text-base font-semibold text-base-content leading-tight pr-6">
          {/* The card's keyboard control (mouse clicks anywhere on the card). */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onPress()
            }}
            disabled={disabled}
            className="text-left focus-visible:outline-none disabled:cursor-not-allowed"
          >
            {title}
          </button>
        </h2>
        <p className="text-xs text-base-content/60 leading-relaxed">{desc}</p>

        {(github || methodologyLink) && (
          <div className="flex items-center gap-2 mt-auto pt-2">
            {methodologyLink && (
              <Link
                to={methodologyLink}
                className="inline-flex items-center gap-1 text-xs text-base-content/50 hover:text-primary transition-colors"
                onClick={(e) => e.stopPropagation()}
              >
                <FontAwesomeIcon icon={faFileLines} className="w-3 h-3" />
                <span>Methodology</span>
              </Link>
            )}
            {github && (
              <a
                href={github}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-base-content/50 hover:text-primary transition-colors ml-auto"
                title="GitHub"
                aria-label="GitHub"
                onClick={(e) => e.stopPropagation()}
              >
                <FontAwesomeIcon icon={faGithub} className="w-3.5 h-3.5" />
                <span>Source</span>
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
