'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import Notice from '@/components/Notice'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('Application error:', error)
  }, [error])

  return (
    <Notice
      code="오류"
      title="문제가 발생했습니다"
      actions={
        <>
          <button type="button" onClick={() => reset()} className="stamp">
            다시 시도
          </button>
          <Link href="/" className="stamp">
            장부로 돌아가기
          </Link>
        </>
      }
    >
      <p>죄송합니다. 페이지를 로드하는 중 오류가 발생했습니다.</p>
    </Notice>
  )
}
