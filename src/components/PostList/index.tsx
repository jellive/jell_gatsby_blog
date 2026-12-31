'use client'

import type React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { postCalendarDate } from '@/lib/post-date'

export interface Post {
  slug: string
  frontMatter: {
    title: string
    date: string
    tags: string[]
    category?: string
  }
  excerpt?: string
}

export interface PostListProps {
  posts: Post[]
}

const PostList = (props: PostListProps) => {
  const { posts } = props
  const router = useRouter()

  // Handler for tag clicks - prevents event propagation and navigates to tag page
  const handleTagClick = (e: React.MouseEvent, tag: string) => {
    e.preventDefault()
    e.stopPropagation()
    router.push(`/tags#${encodeURIComponent(tag)}`)
  }

  // Safe date formatting that works consistently on server and client
  const formatDate = (dateString: string): string => {
    const date = postCalendarDate(dateString)
    if (!date) return dateString

    const months = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ]

    const month = months[date.getUTCMonth()]
    const day = date.getUTCDate().toString().padStart(2, '0')
    const year = date.getUTCFullYear()

    return `${month} ${day}, ${year}`
  }

  const mapPost = posts.map((post: Post) => {
    const { slug, frontMatter, excerpt } = post
    const { date, title, tags } = frontMatter

    const formattedDate = formatDate(date)

    // Filter out TOC-related content from excerpt
    const cleanExcerpt = excerpt
      ?.replace(/목차\s*/g, '')
      .replace(/Table of contents\s*/gi, '')
      .replace(/Table Of Contents\s*/gi, '')
      .replace(/```toc[\s\S]*?```/g, '')
      .replace(/^\s*$\n/gm, '')
      .trim()

    const shouldShowExcerpt = cleanExcerpt && cleanExcerpt.length > 10

    // Filter out undefined tags
    const validTags = tags.filter(tag => tag && tag !== 'undefined')

    return (
      <article
        key={slug}
        className={cn(
          'group cursor-pointer',
          'border-border/40 bg-card rounded-xl border',
          'p-5 sm:p-6',
          'transition-shadow duration-200',
          'shadow-none hover:shadow-xs'
        )}
        data-testid="post-item"
      >
        <Link
          href={`/posts/${slug}`}
          className="block text-inherit no-underline hover:text-inherit"
        >
          <div className="flex items-start justify-between gap-4">
            {/* Content Section */}
            <div className="min-w-0 flex-1">
              {/* Title - larger, tighter tracking */}
              <h2
                className={cn(
                  'font-heading mb-3 text-xl leading-tight font-bold tracking-tight',
                  'md:text-2xl',
                  'text-foreground transition-colors duration-200',
                  'group-hover:text-primary',
                  'line-clamp-2'
                )}
              >
                {title}
              </h2>

              {/* Subtitle/Excerpt */}
              {shouldShowExcerpt && (
                <p
                  className={cn(
                    'text-muted-foreground mb-4 text-sm leading-relaxed',
                    'line-clamp-2'
                  )}
                  data-testid="post-excerpt"
                >
                  {cleanExcerpt}
                </p>
              )}

              {/* Metadata */}
              <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                <time data-testid="post-date">{formattedDate}</time>
                {validTags.length > 0 && (
                  <div
                    className="flex flex-wrap gap-x-2"
                    data-testid="post-tags"
                  >
                    {validTags.map((tag: string) => (
                      <span
                        key={`${slug}-${tag}`}
                        className="text-muted-foreground/70 hover:text-primary cursor-pointer transition-colors duration-200"
                        onClick={e => handleTagClick(e, tag)}
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Hover arrow indicator */}
            <span className="text-muted-foreground/0 group-hover:text-muted-foreground mt-1 hidden shrink-0 transition-all duration-200 sm:block">
              &rarr;
            </span>
          </div>
        </Link>
      </article>
    )
  })

  return (
    <div className="w-full" data-testid="post-list">
      <div className="mx-auto max-w-4xl">
        <div className="animate-slide-up grid gap-4 sm:gap-5 md:gap-6">
          {mapPost}
        </div>
      </div>
    </div>
  )
}

export default PostList
