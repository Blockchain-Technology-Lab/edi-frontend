import { methodologyTo } from '@/routes/routePaths'
import { Link } from '@tanstack/react-router'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import {
  faArrowRight,
  faArrowUpRightFromSquare
} from '@fortawesome/free-solid-svg-icons'

type HomeTopCardProps = {
  title: string
  description: string
  imageSrc: string
  eyebrow?: string
  webUrl?: string
  btnWebsite?: string
  btnWebDesc?: string
  btnMethod?: string
  btnMethodDesc?: string
}

export function HomeTopCard({
  title,
  description,
  imageSrc,
  eyebrow,
  webUrl,
  btnWebsite = 'Website',
  btnWebDesc = '',
  btnMethod = 'Methodology',
  btnMethodDesc = ''
}: HomeTopCardProps) {
  return (
    <section className="@container card overflow-hidden border border-base-300 bg-base-100 shadow-sm">
      <div className="grid @3xl:grid-cols-[auto_minmax(0,1fr)]">
        <figure className="flex items-center justify-center bg-base-200 p-4 sm:p-5">
          <img
            src={imageSrc}
            alt={title || 'EDI'}
            className="aspect-[3/2] w-full max-w-64 object-contain drop-shadow-sm sm:max-w-sm @3xl:w-64 @5xl:w-72"
          />
        </figure>

        <div className="flex min-w-0 flex-col justify-center gap-3 p-5 sm:p-6 @3xl:px-8 @3xl:py-7">
          {eyebrow && (
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-base-content/55">
              {eyebrow}
            </p>
          )}
          {title && (
            <h2 className="font-serif text-xl font-bold leading-tight text-balance text-base-content sm:text-2xl @5xl:text-3xl">
              {title}
            </h2>
          )}
          <p className="max-w-3xl text-sm leading-relaxed text-base-content/75 sm:text-base">
            {description}
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            <Link
              to={methodologyTo as never}
              className="group btn btn-sm gap-2 border border-base-content/15 bg-base-200 font-semibold text-base-content shadow-xs hover:border-base-content/30 hover:bg-base-300"
              title={btnMethodDesc}
            >
              {btnMethod}
              <FontAwesomeIcon
                icon={faArrowRight}
                className="text-xs transition-transform duration-150 group-hover:translate-x-0.5"
              />
            </Link>
            {webUrl && (
              <a
                href={webUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm btn-ghost gap-2 border border-base-content/15 font-medium text-base-content/75 hover:border-base-content/30 hover:bg-base-200 hover:text-base-content"
                title={btnWebDesc}
              >
                {btnWebsite}
                <FontAwesomeIcon
                  icon={faArrowUpRightFromSquare}
                  className="text-[10px] opacity-70"
                />
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
