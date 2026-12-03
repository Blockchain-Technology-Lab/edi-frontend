import { useEffect, useRef } from 'react'
import { Outlet } from '@tanstack/react-router'
import * as RadixTooltip from '@radix-ui/react-tooltip'
import {
  Header,
  TopNav,
  Footer,
  GoogleAnalytics,
  Breadcrumb,
  LoadingBar,
  AboveFooter,
  CommandPalette
} from '@/components'
import { useKeyboardShortcuts } from '@/hooks'

export function RootLayout() {
  useKeyboardShortcuts()

  // Keep in-page jumps (scrollIntoView, #links) clear of the sticky header.
  const topRef = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    const top = topRef.current
    if (!top) return
    const root = document.documentElement
    const observer = new ResizeObserver(() => {
      root.style.scrollPaddingTop = `${top.offsetHeight + 16}px`
    })
    observer.observe(top)
    return () => {
      observer.disconnect()
      root.style.scrollPaddingTop = ''
    }
  }, [])

  return (
    <RadixTooltip.Provider delayDuration={300}>
      <div className="min-h-screen flex flex-col bg-base-100">
        <GoogleAnalytics />
        <CommandPalette />

        {/* Header + nav bar, kept at the top while the page scrolls */}
        <div ref={topRef} className="sticky top-0 z-50">
          <Header />
          <TopNav />
          <LoadingBar />
        </div>

        {/* Main content — window scrolls, no inner scroll container */}
        <main className="flex-1 pb-16">
          <div className="px-4 sm:px-6 py-5 sm:py-6">
            <Breadcrumb />
            <Outlet />
          </div>
        </main>
        <AboveFooter />
        {/* Footer */}
        <div className="bg-base-100 border-t border-base-300">
          <Footer />
        </div>
      </div>
    </RadixTooltip.Provider>
  )
}
