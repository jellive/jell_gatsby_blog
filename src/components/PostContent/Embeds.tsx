'use client'

import dynamic from 'next/dynamic'
import { siteConfig } from '@/lib/config'

// 두 스크립트는 React 가 화면에 붙는 동안 DOM 을 고친다. 붙은 뒤에 싣지 않으면 서버가
// 그린 화면과 어긋나 전체를 다시 그린다(React 오류 #418).
export const Comments = dynamic(() => import('@/components/Comments/Disqus'), {
  ssr: false,
})

const AdBanner = dynamic(
  () => import('@/components/Analytics/GoogleAdSense').then(m => m.AdBanner),
  { ssr: false }
)

export const Advertisement = () => (
  <AdBanner slot={siteConfig.googleAdsenseSlot} className="ad" />
)
