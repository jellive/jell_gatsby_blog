import Link from 'next/link'
import Notice from '@/components/Notice'

export default function TagNotFound() {
  return (
    <Notice
      code="404"
      title="태그를 찾을 수 없습니다"
      actions={
        <>
          <Link href="/tags" className="stamp">
            전체 태그 보기
          </Link>
          <Link href="/" className="stamp">
            장부로 돌아가기
          </Link>
        </>
      }
    >
      <p>요청하신 태그가 없거나 그 태그로 쓴 글이 없습니다.</p>
    </Notice>
  )
}
