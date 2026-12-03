import { useEffect, useState } from 'react'
import { useRouterState } from '@tanstack/react-router'

// A thin progress line along the bottom of its (positioned) parent while a
// route loads. It always completes and hides when loading ends, however
// quickly that happens.
export function LoadingBar() {
  const loading = useRouterState({ select: (state) => state.isLoading })
  const [progress, setProgress] = useState<number | null>(null)

  useEffect(() => {
    if (loading) {
      setProgress(30)
      const timer = setTimeout(() => setProgress(70), 150)
      return () => clearTimeout(timer)
    }
    setProgress((current) => (current === null ? null : 100))
    const timer = setTimeout(() => setProgress(null), 300)
    return () => clearTimeout(timer)
  }, [loading])

  if (progress === null) return null

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5"
    >
      <div
        className="h-full bg-primary transition-[width] duration-300 ease-out"
        style={{ width: `${progress}%` }}
      />
    </div>
  )
}
