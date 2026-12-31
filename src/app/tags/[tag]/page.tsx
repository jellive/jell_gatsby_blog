import { notFound } from 'next/navigation'
import { getAllTags, getPostsByTag } from '@/lib/markdown'
import { toLedgerEntry } from '@/lib/ledger'
import { PostLedger } from '@/components/Ledger'
import type { Metadata } from 'next'
import { siteConfig } from '@/lib/config'
import { pageAlternates } from '@/lib/page-alternates'

interface TagPageProps {
  params: Promise<{
    tag: string
  }>
}

export async function generateStaticParams() {
  const tags = await getAllTags()
  return tags.map(tag => ({ tag }))
}

export async function generateMetadata({
  params,
}: TagPageProps): Promise<Metadata> {
  const resolvedParams = await params
  const decodedTag = decodeURIComponent(resolvedParams.tag)
  const posts = await getPostsByTag(decodedTag)

  if (posts.length === 0) {
    return {
      title: 'Tag Not Found',
    }
  }

  return {
    // Raw title — layout.tsx's metadata.title.template appends sitename.
    title: `${decodedTag} 태그`,
    description: `${decodedTag} 태그가 포함된 블로그 포스트 ${posts.length}개를 확인해보세요.`,
    keywords: [decodedTag, 'blog', 'tag', 'posts'].join(', '),
    openGraph: {
      title: `${decodedTag} 태그 | ${siteConfig.title}`,
      description: `${decodedTag} 태그가 포함된 블로그 포스트 ${posts.length}개`,
      url: `${siteConfig.siteUrl}/tags/${resolvedParams.tag}`,
      siteName: siteConfig.title,
      locale: 'ko_KR',
      type: 'website',
    },
    twitter: {
      card: 'summary',
      title: `${decodedTag} 태그 | ${siteConfig.title}`,
      description: `${decodedTag} 태그가 포함된 블로그 포스트 ${posts.length}개`,
      creator: '@jellive',
      site: '@jellive',
    },
    alternates: pageAlternates(
      `${siteConfig.siteUrl}/tags/${resolvedParams.tag}`
    ),
  }
}

export default async function TagPage({ params }: TagPageProps) {
  const resolvedParams = await params
  const decodedTag = decodeURIComponent(resolvedParams.tag)
  const posts = await getPostsByTag(decodedTag)

  if (posts.length === 0) {
    notFound()
  }

  return (
    <div className="sheet">
      <header className="sheet-head">
        <h1>#{decodedTag}</h1>
        <p>{posts.length}개의 포스트</p>
      </header>
      <PostLedger
        label={`${decodedTag} 태그가 붙은 글`}
        entries={posts.map(toLedgerEntry)}
      />
    </div>
  )
}
