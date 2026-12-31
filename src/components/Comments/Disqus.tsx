'use client'

import { useEffect } from 'react'
import { siteConfig } from '@/lib/config'

interface DisqusProps {
  url: string
  identifier: string
  title: string
}

declare global {
  interface Window {
    DISQUS?: any
    disqus_config: () => void
  }
}

interface DisqusThis {
  page: {
    url: string
    identifier: string
    title: string
  }
}

export default function Disqus({ url, identifier, title }: DisqusProps) {
  const shortname = siteConfig.disqusShortname
  const isProduction = process.env.NODE_ENV === 'production' && shortname

  useEffect(() => {
    if (!isProduction || typeof window === 'undefined') return

    // Configure Disqus
    window.disqus_config = function (this: DisqusThis) {
      this.page.url = url
      this.page.identifier = identifier
      this.page.title = title
    }

    // Load Disqus
    if (window.DISQUS) {
      // If Disqus is already loaded, reset it
      window.DISQUS.reset({
        reload: true,
        config: window.disqus_config,
      })
    } else {
      // Load Disqus for the first time
      const script = document.createElement('script')
      script.src = `https://${shortname}.disqus.com/embed.js`
      script.setAttribute('data-timestamp', String(Number(new Date())))
      script.async = true
      document.head.appendChild(script)
    }
  }, [url, identifier, title, shortname, isProduction])

  // Disqus 는 그릴 때의 글자색으로 밝은 판과 어두운 판을 고르고, 그 뒤로는 바꾸지 않는다.
  useEffect(() => {
    const root = document.documentElement
    let dark = root.classList.contains('dark')

    const observer = new MutationObserver(() => {
      if (root.classList.contains('dark') === dark) return
      dark = !dark
      // 아직 안 떴으면 뜰 때 지금 색을 본다
      window.DISQUS?.reset({ reload: true, config: window.disqus_config })
    })
    observer.observe(root, { attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])

  if (!isProduction) {
    return <p>댓글은 프로덕션 환경에서만 표시됩니다.</p>
  }

  return (
    <>
      <div id="disqus_thread" />
      <noscript>
        Please enable JavaScript to view the{' '}
        <a href="https://disqus.com/?ref_noscript">
          comments powered by Disqus.
        </a>
      </noscript>
    </>
  )
}
