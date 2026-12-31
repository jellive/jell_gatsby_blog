'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'

/** 글 위로 올라온 색인표. 온 곳, 장부, 이 글의 분류로 돌아간다 */
export default function BackNavigation({
  category,
}: {
  /** 분류 이름과 그 분류의 글 목록 주소. 분류가 없는 글은 주소도 없다 */
  category: { name: string; href?: string }
}) {
  const router = useRouter()

  const goBack = () => {
    if (window.history.length > 1) router.back()
    else router.push('/')
  }

  return (
    <nav className="tabs" aria-label="위치">
      <button type="button" onClick={goBack} data-testid="back-navigation">
        뒤로
      </button>
      <Link href="/">장부</Link>
      {category.href ? (
        <Link href={category.href} data-testid="post-category">
          {category.name}
        </Link>
      ) : (
        <span data-testid="post-category">{category.name}</span>
      )}
    </nav>
  )
}
