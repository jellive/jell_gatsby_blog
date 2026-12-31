'use client'

import { useEffect, useState } from 'react'
import { ArrowUp } from 'lucide-react'

export default function ScrollToTop() {
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const check = () => setIsVisible(window.scrollY > 400)
    document.addEventListener('scroll', check, { passive: true })
    return () => document.removeEventListener('scroll', check)
  }, [])

  if (!isVisible) return null

  return (
    <button
      type="button"
      onClick={() => {
        const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
        window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' })
      }}
      aria-label="맨 위로 이동"
      title="맨 위로 이동"
      className="bg-cloth text-cloth-ink border-paper fixed right-3 bottom-3 z-40 flex size-12 items-center justify-center rounded-[3px] border-2"
    >
      <ArrowUp aria-hidden="true" strokeWidth={2.5} />
    </button>
  )
}
