'use client'

import { useEffect, useRef, useState } from 'react'

/** 글 옆의 차례. 휴대폰에서는 접어 두고 누르면 편다 */
export default function Toc({ html }: { html: string }) {
  const nav = useRef<HTMLElement>(null)
  const [isOpen, setIsOpen] = useState(false)
  const count = html.match(/<a /g)?.length ?? 0

  // 지금 읽는 절을 표시하고, 차례가 길면 그 절이 보이게 차례를 민다
  useEffect(() => {
    const links = [...(nav.current?.querySelectorAll('a') ?? [])]
    const headings = links.map(link =>
      document.getElementById(decodeURIComponent(link.hash.slice(1)))
    )
    let active = -1

    const mark = () => {
      const next = headings.findIndex(
        heading => heading && heading.getBoundingClientRect().top >= 100
      )
      const passed = next === -1 ? headings.length - 1 : next - 1
      if (passed === active) return
      links[active]?.classList.remove('toc-active')
      links[active]?.removeAttribute('aria-current')
      active = passed
      const link = links[active]
      if (!link) return
      link.classList.add('toc-active')
      link.setAttribute('aria-current', 'location')

      const box = nav.current?.parentElement
      if (box && box.scrollHeight > box.clientHeight) {
        box.scrollTop = link.offsetTop - box.clientHeight / 2
      }
    }

    mark()
    document.addEventListener('scroll', mark, { passive: true })
    return () => document.removeEventListener('scroll', mark)
  }, [html])

  return (
    <nav
      ref={nav}
      aria-label="차례"
      className="toc"
      data-open={isOpen}
      data-testid="toc"
    >
      <p className="text-muted max-book:hidden mb-1 text-[15px] font-bold">
        차례
      </p>
      <button
        type="button"
        onClick={() => setIsOpen(open => !open)}
        aria-expanded={isOpen}
        className="stamp book:hidden my-2 w-full"
      >
        차례 {count}개 {isOpen ? '접기' : '펼치기'}
      </button>
      <div className="contents" dangerouslySetInnerHTML={{ __html: html }} />
    </nav>
  )
}
