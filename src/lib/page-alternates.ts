import type { Metadata } from 'next'
import { siteConfig } from './config'

/**
 * 페이지가 `alternates` 를 적지 않으면 layout 의 홈 주소가 그 페이지의 canonical 이 되고,
 * 일부만 적으면 layout 의 나머지(RSS 링크 등)가 통째로 사라진다. Next.js 는 이 칸을 합치지
 * 않고 바꿔 끼운다. 그래서 페이지마다 자기 주소를 넣어 이 함수로 전부 적는다.
 */
export function pageAlternates(
  url: string
): NonNullable<Metadata['alternates']> {
  return {
    canonical: url,
    languages: {
      'ko-KR': url,
      'x-default': url,
    },
    // 이 링크 태그가 없으면 RSS 리더·아그리게이터가 피드를 자동으로 찾지 못한다.
    types: {
      'application/rss+xml': [
        { url: `${siteConfig.siteUrl}/rss.xml`, title: siteConfig.title },
      ],
    },
  }
}
