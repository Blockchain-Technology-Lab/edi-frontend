import { useRef, useState } from 'react'
import * as RadixTooltip from '@radix-ui/react-tooltip'
import {
  formatShare,
  getLedgerColor,
  getLedgerDisplayName,
  type PlatformCountries
} from '@/utils'

// The map's long names, shortened where the list is tight.
const SHORT_NAMES: Record<string, string> = {
  'United States of America': 'USA',
  'United Kingdom': 'UK'
}
const shortCountry = (country: string) => SHORT_NAMES[country] ?? country

// Top, second and third country in the bar: one colour, fading.
const SEGMENT_OPACITY = [1, 0.5, 0.25]

// The detail behind a row: its top countries and what the shares leave out.
function PlatformDetail({ platform }: { platform: PlatformCountries }) {
  const torShare = platform.tor / (platform.tor + platform.located)
  return (
    <div className="flex min-w-44 flex-col gap-1">
      <span className="font-semibold">
        {getLedgerDisplayName(platform.ledger, 'geography')}
      </span>
      {platform.top.map((c, i) => (
        <span key={c.country} className="flex gap-2">
          <span className="w-3 tabular-nums opacity-60">{i + 1}</span>
          <span className="flex-1">{c.country}</span>
          <span className="tabular-nums">{formatShare(c.share)}</span>
        </span>
      ))}
      <span className="opacity-70">
        {platform.located.toLocaleString('en-GB')} nodes in{' '}
        {platform.countryCount} countries
        {torShare >= 0.01 &&
          `. Another ${Math.round(torShare * 100)}% of nodes use Tor and aren't counted.`}
      </span>
    </div>
  )
}

// One platform. Its detail opens on hover or focus, and on tap for touch
// screens (which have no hover), so the list never changes height.
function PlatformRow({ platform }: { platform: PlatformCountries }) {
  const [open, setOpen] = useState(false)
  // Whether it was open when the press began, before Radix's own pointer
  // and focus handling changed it; a press toggles from there.
  const wasOpen = useRef(false)
  const color = getLedgerColor(platform.ledger, 'geography')
  const first = platform.top[0]
  return (
    <li>
      <RadixTooltip.Root open={open} onOpenChange={setOpen}>
        <RadixTooltip.Trigger asChild>
          <button
            type="button"
            onPointerDown={() => (wasOpen.current = open)}
            onClick={(event) => {
              // Stops Radix closing it again on click.
              event.preventDefault()
              setOpen(!wasOpen.current)
            }}
            className="flex w-full flex-col gap-1 rounded-md px-1 py-1 text-left text-sm hover:bg-base-200/60 focus-visible:outline-2 focus-visible:outline-primary"
          >
            <span className="flex w-full min-w-0 items-baseline gap-2">
              <span className="flex min-w-0 shrink items-center gap-1.5 text-base-content/70">
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: color }}
                />
                <span className="leading-tight">
                  {getLedgerDisplayName(platform.ledger, 'geography')}
                </span>
              </span>
              <span className="ml-auto shrink-0 font-semibold text-base-content">
                {shortCountry(first.country)}
              </span>
              <span className="w-11 shrink-0 text-right text-xs font-semibold tabular-nums text-base-content">
                {formatShare(first.share)}
              </span>
            </span>
            {/* Top three countries side by side; the rest is the track. */}
            <span className="flex h-1.5 w-full overflow-hidden rounded-full bg-base-200">
              {platform.top.map((c, i) => (
                <span
                  key={c.country}
                  className="h-full border-r border-base-100 last:border-r-0"
                  style={{
                    width: `${c.share * 100}%`,
                    backgroundColor: color,
                    opacity: SEGMENT_OPACITY[i]
                  }}
                />
              ))}
            </span>
          </button>
        </RadixTooltip.Trigger>
        <RadixTooltip.Portal>
          <RadixTooltip.Content
            side="top"
            sideOffset={6}
            collisionPadding={8}
            className="z-50 max-w-xs rounded-md bg-neutral px-2.5 py-2 text-xs leading-snug text-neutral-content shadow-lg"
          >
            <PlatformDetail platform={platform} />
            <RadixTooltip.Arrow className="fill-neutral" />
          </RadixTooltip.Content>
        </RadixTooltip.Portal>
      </RadixTooltip.Root>
    </li>
  )
}

// Each platform's largest country and its share of that platform's nodes,
// most concentrated first.
export function TopCountryPerPlatform({
  platforms
}: {
  platforms: PlatformCountries[]
}) {
  return (
    <div className="flex flex-col gap-1">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-base-content/55">
        Top country per platform
      </p>
      <ol className="flex flex-col">
        {platforms.map((p) => (
          <PlatformRow key={p.ledger} platform={p} />
        ))}
      </ol>
      <p className="px-1 pt-1 text-[11px] text-base-content/50">
        Bars show the top three countries. Hover or tap a platform for details.
      </p>
    </div>
  )
}
