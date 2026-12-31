'use client'

import { useEffect, useState } from 'react'

/** 본문을 얼마나 읽었는지 화면 맨 위에 빨간 줄로 긋는다 */
export default function ReadingProgress({ target }: { target: string }) {
  const [percent, setPercent] = useState(0)

  useEffect(() => {
    const measure = () => {
      const content = document.querySelector(target)
      if (!content) return
      const { top, height } = content.getBoundingClientRect()
      const distance = height - window.innerHeight
      const read = distance > 0 ? -top / distance : Number(top < 0)
      setPercent(Math.round(Math.min(1, Math.max(0, read)) * 100))
    }

    measure()
    window.addEventListener('scroll', measure, { passive: true })
    window.addEventListener('resize', measure, { passive: true })
    return () => {
      window.removeEventListener('scroll', measure)
      window.removeEventListener('resize', measure)
    }
  }, [target])

  return (
    <div
      role="progressbar"
      aria-label="읽은 정도"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      className="bg-red-line fixed inset-x-0 top-0 z-40 h-1 origin-left"
      style={{ transform: `scaleX(${percent / 100})` }}
    />
  )
}
