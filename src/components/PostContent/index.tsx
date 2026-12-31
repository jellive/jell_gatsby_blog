import Link from 'next/link'
import BackNavigation from '@/components/BackNavigation'
import ImageViewer from '@/components/ImageViewer'
import { PostLedger } from '@/components/Ledger'
import { Advertisement, Comments } from '@/components/PostContent/Embeds'
import ReadingProgress from '@/components/ReadingProgress'
import ScrollableBlocks from '@/components/ScrollableBlocks'
import SocialShare from '@/components/SocialShare'
import Toc from '@/components/Toc'
import { siteConfig } from '@/lib/config'
import {
  categoryName,
  ledgerDate,
  type LedgerEntry,
  toLedgerEntry,
} from '@/lib/ledger'
import type { PostData } from '@/lib/markdown'

interface PostContentProps {
  post: PostData
  /** 장부 줄에 맞게 다듬은 본문(post-html.ts) */
  html: string
  older?: PostData
  newer?: PostData
  related: LedgerEntry[]
}

const tagHref = (tag: string) => `/tags/${encodeURIComponent(tag)}`

export default function PostContent({
  post,
  html,
  older,
  newer,
  related,
}: PostContentProps) {
  const { slug, frontMatter, tableOfContents } = post
  const { title, tags, category } = frontMatter
  const { date, spent, left } = toLedgerEntry(post)
  const { year, day } = ledgerDate(date)
  const url = `${siteConfig.siteUrl}/posts/${slug}`

  return (
    <>
      <ReadingProgress target=".prose" />
      <BackNavigation
        category={{
          name: categoryName(category, slug),
          ...(category !== 'Uncategorized' && { href: tagHref(category) }),
        }}
      />

      <article className="sheet post" data-testid="post-content">
        <div className="post-ruling" aria-hidden="true" />
        <header className="post-head">
          <h1 className="post-title">{title}</h1>
        </header>

        <aside className="post-side" aria-label="이 글의 장부">
          <div className="post-side-inner">
            <dl data-testid="post-metadata">
              <dt>날짜</dt>
              <dd>
                <time dateTime={date} data-testid="post-date">
                  {year ? `${year}. ${day}` : day}
                </time>
              </dd>
              {spent && (
                <>
                  <dt>쓴 것</dt>
                  <dd className="spent" data-testid="post-spent">
                    {spent}
                  </dd>
                </>
              )}
              {left && (
                <>
                  <dt>남은 것</dt>
                  <dd data-testid="post-left">{left}</dd>
                </>
              )}
            </dl>
            {tableOfContents && <Toc html={tableOfContents} />}
          </div>
        </aside>

        <div
          className="prose"
          data-testid="post-body"
          dangerouslySetInnerHTML={{ __html: html }}
        />
        <ImageViewer container=".prose" />
        <ScrollableBlocks container=".prose" />

        <div className="post-foot">
          {tags.length > 0 && (
            <section aria-labelledby="post-tags">
              <h2 id="post-tags">태그</h2>
              <ul className="flex flex-wrap gap-x-5" data-testid="post-tags">
                {tags.map(tag => (
                  <li key={tag}>
                    <Link
                      href={tagHref(tag)}
                      className="text-pen inline-flex min-h-11 min-w-11 items-center underline underline-offset-4 hover:decoration-2"
                    >
                      #{tag}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="post-share">
            <h2 id="post-share">이 글 나누기</h2>
            <SocialShare url={url} title={title} />
          </section>

          {(older ?? newer) && (
            <section className="wide" data-testid="post-neighbours">
              <h2 id="post-neighbours">앞뒤 글</h2>
              <nav aria-labelledby="post-neighbours">
                <table
                  role="presentation"
                  className="ledger border-rule border-t-2"
                >
                  <tbody>
                    {newer && <Neighbour side="다음" post={newer} />}
                    {older && <Neighbour side="이전" post={older} />}
                  </tbody>
                </table>
              </nav>
            </section>
          )}

          {related.length > 0 && (
            <section
              className="wide"
              aria-labelledby="post-related"
              data-testid="post-related"
            >
              <h2 id="post-related">관련 글</h2>
              <PostLedger entries={related} label="관련 글" />
            </section>
          )}

          <Advertisement />

          <section aria-labelledby="post-comments" data-testid="comments">
            <h2 id="post-comments">댓글</h2>
            <Comments url={url} identifier={slug} title={title} />
          </section>
        </div>
      </article>
    </>
  )
}

function Neighbour({ side, post }: { side: string; post: PostData }) {
  const { title } = post.frontMatter
  return (
    <tr>
      <td>{side}</td>
      <td>
        <Link
          href={`/posts/${post.slug}`}
          prefetch={false}
          className="title"
          aria-label={`${side} 글: ${title}`}
        >
          {title}
        </Link>
      </td>
    </tr>
  )
}
