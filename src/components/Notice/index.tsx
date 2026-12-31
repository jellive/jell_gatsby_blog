import type { ReactNode } from 'react'

/** 보여 줄 글이 없을 때의 종이 한 장(없는 주소, 오류) */
export default function Notice({
  code,
  title,
  actions,
  children,
}: {
  /** 겹줄 왼쪽에 크게 적는 말 */
  code: string
  title: string
  actions: ReactNode
  children: ReactNode
}) {
  return (
    <div className="sheet notice">
      <h1>{code}</h1>
      <div>
        <h2>{title}</h2>
        {children}
        <div className="mt-row flex flex-wrap gap-3">{actions}</div>
      </div>
    </div>
  )
}
