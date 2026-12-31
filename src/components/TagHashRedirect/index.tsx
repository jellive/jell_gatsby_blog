'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

/** 다른 사이트에 `/tags#태그` 꼴로 걸린 주소를 그 태그의 글 목록으로 보낸다 */
export default function TagHashRedirect() {
  const router = useRouter()

  useEffect(() => {
    // location.hash 는 이미 인코딩된 값이다. 뒤로 가기가 이 주소로 돌아와 다시
    // 튕기지 않게 기록을 남기지 않는다.
    const tag = location.hash.slice(1)
    if (tag) router.replace(`/tags/${tag}`)
  }, [router])

  return null
}
