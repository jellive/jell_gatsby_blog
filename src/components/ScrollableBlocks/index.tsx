'use client'

import { useEffect } from 'react'

/** 폭을 넘친 코드와 표에만 초점이 가게 한다. 사파리는 넘친 상자를 키보드로 밀 수 없다 */
export default function ScrollableBlocks({ container }: { container: string }) {
  useEffect(() => {
    const blocks = document.querySelectorAll<HTMLElement>(
      `${container} :is(pre, .table-scroll)`
    )
    const observer = new ResizeObserver(entries => {
      for (const { target } of entries) {
        if (target.scrollWidth > target.clientWidth) {
          target.setAttribute('tabindex', '0')
        } else {
          target.removeAttribute('tabindex')
        }
      }
    })
    blocks.forEach(block => observer.observe(block))
    return () => observer.disconnect()
  }, [container])

  return null
}
