import type { ReactNode } from 'react'

// One card for a page's filters, so controls sit side by side instead of
// each taking a full-width card. Children are rows (see FilterRow).
export function FilterCard({
  title = 'Filters',
  children
}: {
  title?: string
  children: ReactNode
}) {
  return (
    <div className="card border border-base-300 shadow-sm bg-base-100 overflow-hidden">
      <div className="px-4 py-2.5 bg-base-200/50 border-b border-base-300">
        <h3 className="text-sm font-semibold text-base-content">{title}</h3>
      </div>
      <div className="flex flex-col divide-y divide-base-300">{children}</div>
    </div>
  )
}

// A row of filter groups that sit side by side and wrap when space runs out.
// `boxed` outlines each group, so its options clearly belong to its label.
export function FilterRow({
  children,
  boxed = false
}: {
  children: ReactNode
  boxed?: boolean
}) {
  return (
    <div
      className={`flex flex-wrap px-4 py-3.5 ${
        boxed
          ? 'gap-3 [&>*]:rounded-lg [&>*]:border [&>*]:border-base-300 [&>*]:bg-base-200/30 [&>*]:px-3 [&>*]:pt-2.5 [&>*]:pb-1.5'
          : 'gap-x-12 gap-y-4'
      }`}
    >
      {children}
    </div>
  )
}
