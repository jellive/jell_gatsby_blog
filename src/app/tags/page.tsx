import type { Metadata } from 'next'
import Link from 'next/link'
import TagHashRedirect from '@/components/TagHashRedirect'
import { countNames } from '@/lib/ledger'
import { getAllPosts } from '@/lib/markdown'
import { siteConfig } from '@/lib/config'
import { pageAlternates } from '@/lib/page-alternates'

export const metadata: Metadata = {
  // Raw title — layout.tsx's metadata.title.template appends sitename.
  title: 'Tags',
  description: '블로그의 모든 태그를 확인해보세요.',
  alternates: pageAlternates(`${siteConfig.siteUrl}/tags`),
}

export default async function TagsPage() {
  const posts = await getAllPosts()
  const counts = countNames(posts.flatMap(post => post.frontMatter.tags))
  const most = counts[0]?.[1] ?? 1
  const tags = counts.sort(([a], [b]) =>
    a.toLowerCase() < b.toLowerCase() ? -1 : 1
  )

  return (
    <div className="sheet">
      <TagHashRedirect />
      <header className="sheet-head">
        <h1>태그</h1>
        <p>
          모두 {tags.length}개입니다. 많이 쓴 태그일수록 크게 적었습니다. 누르면
          그 태그의 글만 모아 봅니다.
        </p>
      </header>
      <ul className="tag-list" data-testid="tag-list">
        {tags.map(([tag, count]) => (
          <li key={tag} data-testid="tag-item">
            <Link
              href={`/tags/${encodeURIComponent(tag)}`}
              prefetch={false}
              style={{ fontSize: tagSize(count / most) }}
            >
              {tag} <span>{count}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

const tagSize = (share: number) => {
  if (share >= 0.8) return 31
  if (share >= 0.4) return 25
  if (share >= 0.2) return 20
  return 17
}
