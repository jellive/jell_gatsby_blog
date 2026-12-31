import Link from 'next/link'
import Notice from '@/components/Notice'

export default function NotFound() {
  return (
    <Notice
      code="404"
      title="페이지를 찾을 수 없습니다"
      actions={
        <>
          <Link href="/" className="stamp">
            장부로 돌아가기
          </Link>
          <Link href="/search" className="stamp">
            글 찾기
          </Link>
        </>
      }
    >
      <p>요청하신 페이지가 존재하지 않거나 이동되었을 수 있습니다.</p>
    </Notice>
  )
}
