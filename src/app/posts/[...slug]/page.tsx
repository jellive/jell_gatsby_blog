import { notFound } from 'next/navigation'
import { neighbours, toLedgerEntry } from '@/lib/ledger'
import { getAllPosts, getPostBySlug } from '@/lib/markdown'
import { layOutPostHtml } from '@/lib/post-html'
import { postImageSizes } from '@/lib/post-images'
import { getRelatedPosts } from '@/lib/related-posts'
import { markdownToPlainText, truncate } from '@/lib/plain-text'
import { siteConfig } from '@/lib/config'
import { pageAlternates } from '@/lib/page-alternates'
import type { Metadata } from 'next'
import PostContent from '@/components/PostContent'
import StructuredData from '@/components/StructuredData'

interface PostPageProps {
  params: Promise<{
    slug: string[]
  }>
}

export async function generateStaticParams() {
  const posts = await getAllPosts()
  return posts.map(post => ({
    slug: post.slug.split('/'),
  }))
}

export async function generateMetadata({
  params,
}: PostPageProps): Promise<Metadata> {
  const resolvedParams = await params
  // URL decode each slug segment to handle encoded paths like dev%2Fblog
  const decodedSlug = resolvedParams.slug
    .map(segment => {
      try {
        return decodeURIComponent(segment)
      } catch (error) {
        console.warn('Failed to decode URL segment:', segment, error)
        return segment
      }
    })
    .join('/')

  const post = await getPostBySlug(decodedSlug)

  if (!post) {
    return {
      title: 'Post Not Found',
    }
  }

  const postUrl = `${siteConfig.siteUrl}/posts/${resolvedParams.slug.join('/')}`
  const excerpt = truncate(markdownToPlainText(post.content), 155)

  return {
    // Raw title — layout.tsx's metadata.title.template appends sitename.
    title: post.frontMatter.title,
    description: excerpt,
    keywords: post.frontMatter.tags.join(', '),
    authors: [{ name: siteConfig.author }],
    creator: siteConfig.author,
    publisher: siteConfig.author,
    openGraph: {
      title: post.frontMatter.title,
      description: excerpt,
      url: postUrl,
      siteName: siteConfig.title,
      locale: 'ko_KR',
      type: 'article',
      publishedTime: post.frontMatter.date,
      modifiedTime: post.frontMatter.date,
      authors: [siteConfig.author],
      tags: post.frontMatter.tags,
      section: post.frontMatter.category,
    },
    twitter: {
      card: 'summary_large_image',
      title: post.frontMatter.title,
      description: excerpt,
      creator: '@jellive',
      site: '@jellive',
    },
    alternates: pageAlternates(postUrl),
    category: post.frontMatter.category,
  }
}

export default async function PostPage({ params }: PostPageProps) {
  const resolvedParams = await params
  // URL decode each slug segment to handle encoded paths like dev%2Fblog
  const decodedSlug = resolvedParams.slug
    .map(segment => {
      try {
        return decodeURIComponent(segment)
      } catch (error) {
        console.warn('Failed to decode URL segment:', segment, error)
        return segment
      }
    })
    .join('/')

  const post = await getPostBySlug(decodedSlug)

  if (!post) {
    notFound()
  }

  const postUrl = `${siteConfig.siteUrl}/posts/${decodedSlug}`
  const excerpt = truncate(markdownToPlainText(post.content), 155)
  const allPosts = await getAllPosts()
  const html = layOutPostHtml(
    post.htmlContent,
    await postImageSizes(post.htmlContent)
  )

  return (
    <>
      <StructuredData
        type="article"
        includeBaseData={false}
        data={{
          title: post.frontMatter.title,
          description: excerpt,
          url: postUrl,
          datePublished: post.frontMatter.date,
          dateModified: post.frontMatter.date,
          author: siteConfig.author,
          tags: post.frontMatter.tags,
          category: post.frontMatter.category,
        }}
      />
      <PostContent
        post={post}
        html={html}
        {...neighbours(allPosts, post.slug)}
        related={getRelatedPosts(post, allPosts).map(toLedgerEntry)}
      />
    </>
  )
}
