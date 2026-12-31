'use client'

import { useEffect, useState } from 'react'
import { Monitor, Moon, Sun } from 'lucide-react'
import { THEME_KEY, type Theme, applyTheme, isTheme } from '@/lib/theme'

const NEXT: Record<Theme, Theme> = {
  system: 'light',
  light: 'dark',
  dark: 'system',
}

const NAME: Record<Theme, string> = {
  system: '시스템',
  light: '라이트',
  dark: '다크',
}

const ICON = { system: Monitor, light: Sun, dark: Moon }

export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme | null>(null)

  // 저장해 둔 값은 브라우저에만 있다. 서버가 그린 화면과 어긋나지 않게 붙은 뒤에 읽는다.
  useEffect(() => {
    const saved = localStorage.getItem(THEME_KEY)
    const initial = isTheme(saved) ? saved : 'system'
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage 는 브라우저에서만 읽을 수 있다
    setTheme(initial)
    applyTheme(initial)
  }, [])

  useEffect(() => {
    if (theme !== 'system') return undefined
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const follow = () => applyTheme('system')
    media.addEventListener('change', follow)
    return () => media.removeEventListener('change', follow)
  }, [theme])

  const change = () => {
    if (!theme) return
    const next = NEXT[theme]
    setTheme(next)
    applyTheme(next)
    localStorage.setItem(THEME_KEY, next)
  }

  const Icon = ICON[theme ?? 'system']

  return (
    <button
      type="button"
      onClick={change}
      disabled={!theme}
      aria-label={
        theme ? `현재 테마: ${NAME[theme]}, 클릭하여 변경` : '테마 변경'
      }
      title="테마 변경"
      className="flex size-11 items-center justify-center"
      data-testid={theme ? 'theme-toggle' : undefined}
    >
      <Icon aria-hidden="true" className="size-[22px]" strokeWidth={2.25} />
    </button>
  )
}
