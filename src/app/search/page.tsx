import { countNames, toLedgerEntry } from '@/lib/ledger'
import { getAllPosts } from '@/lib/markdown'
import SearchInteractive from '@/components/SearchInteractive'
import type { Metadata } from 'next'
import { siteConfig } from '@/lib/config'
import { pageAlternates } from '@/lib/page-alternates'

export const metadata: Metadata = {
  // Raw title — layout.tsx's metadata.title.template appends sitename.
  title: 'Search',
  description: '블로그 포스트를 검색해보세요.',
  alternates: pageAlternates(`${siteConfig.siteUrl}/search`),
}

export default async function Search() {
  const posts = await getAllPosts()

  return (
    <SearchInteractive
      entries={posts.map(toLedgerEntry)}
      tags={countNames(posts.flatMap(post => post.frontMatter.tags))}
      categories={countNames(posts.map(post => post.frontMatter.category))}
    />
  )
}
