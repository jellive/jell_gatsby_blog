'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import ThemeToggle from '@/components/ThemeToggle'
import { useCommandPalette } from '@/components/CommandPalette/CommandPaletteProvider'

const MENU = [
  { href: '/', name: '장부' },
  { href: '/tags', name: '태그' },
  { href: '/projects', name: '만든 것' },
  { href: '/search', name: '찾기' },
]

/** 장부의 앞표지 */
export default function Header({ siteTitle }: { siteTitle: string }) {
  // 배포본은 `/tags/` 처럼 끝에 슬래시가 붙은 주소로 열린다
  const pathname = usePathname().replace(/(.)\/$/, '$1')
  const { openPalette } = useCommandPalette()
  const [shortcut, setShortcut] = useState('⌘K')
  // 다른 쪽에는 그 쪽의 h1 이 따로 있다
  const Title = pathname === '/' ? 'h1' : 'p'

  useEffect(() => {
    if (!/Mac|iPhone|iPad/.test(navigator.userAgent)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- 자판 종류는 브라우저에서만 안다
      setShortcut('Ctrl K')
    }
  }, [])

  return (
    <header className="text-cloth-ink book:mb-5 book:gap-5 mx-1.5 mb-3.5 flex flex-wrap items-center justify-between gap-x-5 gap-y-1">
      <Title className="font-title text-[clamp(27px,3.3vw,42px)] leading-tight font-bold tracking-[-0.03em]">
        <Link href="/" className="inline-block py-1.5">
          {siteTitle}
        </Link>
      </Title>

      <nav
        aria-label="주요 메뉴"
        className="book:gap-3 -mx-1.5 flex flex-wrap items-center"
      >
        {MENU.map(({ href, name }) => {
          const current = pathname === href
          return (
            <Link
              key={href}
              href={href}
              aria-current={current ? 'page' : undefined}
              className="flex min-h-11 min-w-11 items-center px-1.5 font-bold underline decoration-2 underline-offset-[6px] hover:decoration-4 aria-[current]:decoration-(--focus) aria-[current]:decoration-4"
            >
              {name}
            </Link>
          )
        })}
        <button
          type="button"
          onClick={openPalette}
          aria-label={`빠른 찾기 열기 (${shortcut})`}
          className="border-cloth-soft book:flex hidden h-8 items-center rounded-[3px] border-[1.5px] px-2 text-[15px] font-bold hover:border-current"
        >
          {shortcut}
        </button>
        <ThemeToggle />
      </nav>
    </header>
  )
}
