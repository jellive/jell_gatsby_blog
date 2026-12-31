'use client'

import Notice from '@/components/Notice'
import { themeScript } from '@/lib/theme'
import { fontVariables } from './fonts'
import './globals.css'

/** 표지와 바닥글까지 못 그릴 때 layout 대신 나온다 */
export default function GlobalError({
  error: _error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html lang="ko" className={fontVariables} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <main className="book">
          <Notice
            code="오류"
            title="심각한 오류가 발생했습니다"
            actions={
              <>
                <button type="button" onClick={() => reset()} className="stamp">
                  다시 시도
                </button>
                {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- 망가진 화면을 버리고 새로 연다 */}
                <a href="/" className="stamp">
                  장부로 돌아가기
                </a>
              </>
            }
          >
            <p>죄송합니다. 예기치 않은 오류가 발생했습니다.</p>
          </Notice>
        </main>
      </body>
    </html>
  )
}
