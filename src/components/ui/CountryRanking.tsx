import {
  formatShare,
  getLedgerColor,
  getLedgerDisplayName,
  type CountryRank
} from '@/utils'

// Countries ranked by nodes, with each one's share. Tap a country to see
// its nodes per platform (the map shows this only on hover).
export function CountryRanking({
  top,
  others
}: {
  top: CountryRank[]
  others: { countries: number; nodes: number; share: number }
}) {
  const max = top[0]?.nodes ?? 0
  return (
    <div className="flex flex-col gap-1">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-base-content/55">
        Top countries
      </p>
      <ol className="flex flex-col">
        {top.map((c, i) => (
          <li key={c.country}>
            <details className="group">
              <summary className="grid cursor-pointer list-none grid-cols-[1.25rem_minmax(0,1fr)_3.5rem_3rem] items-center gap-2 rounded-md px-1 py-1 text-sm hover:bg-base-200/60 [&::-webkit-details-marker]:hidden">
                <span className="text-xs tabular-nums text-base-content/45">
                  {i + 1}
                </span>
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="truncate text-base-content">
                    {c.country}
                  </span>
                  <span className="h-1.5 rounded-full bg-base-200">
                    <span
                      className="block h-full rounded-full bg-primary/70"
                      style={{ width: `${(c.nodes / max) * 100}%` }}
                    />
                  </span>
                </span>
                <span className="text-right font-semibold tabular-nums text-base-content">
                  {c.nodes.toLocaleString('en-GB')}
                </span>
                <span className="text-right text-xs tabular-nums text-base-content/60">
                  {formatShare(c.share)}
                </span>
              </summary>
              {/* Nodes per platform in this country. */}
              <ul className="mb-1 ml-7 mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-base-content/70">
                {c.breakdown.map((b) => (
                  <li key={b.ledger} className="flex items-center gap-1.5">
                    <span
                      className="size-2 rounded-full"
                      style={{
                        backgroundColor: getLedgerColor(b.ledger, 'geography')
                      }}
                    />
                    {getLedgerDisplayName(b.ledger, 'geography')}
                    <span className="tabular-nums text-base-content">
                      {b.nodes.toLocaleString('en-GB')}
                    </span>
                  </li>
                ))}
              </ul>
            </details>
          </li>
        ))}
      </ol>
      {others.countries > 0 && (
        <p className="grid grid-cols-[1.25rem_minmax(0,1fr)_3.5rem_3rem] gap-2 px-1 pt-1 text-xs text-base-content/55">
          <span />
          <span>{others.countries} other countries</span>
          <span className="text-right tabular-nums">
            {others.nodes.toLocaleString('en-GB')}
          </span>
          <span className="text-right tabular-nums">
            {formatShare(others.share)}
          </span>
        </p>
      )}
    </div>
  )
}
